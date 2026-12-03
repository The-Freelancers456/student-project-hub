# Architecture

Status: **approved**. Foundation, authentication, the landing page, the dashboard, projects and tasks
(Phases 2 to 6) are implemented; the other features described here are planned.

## 1. Requirements and assumptions

Student Project Hub takes a final-year academic project from idea to submission:
planning, tasks, files, collaboration, reports, slides, diagrams and viva practice.

Assumptions to confirm:

| #   | Assumption                                                                                                                  |
| --- | --------------------------------------------------------------------------------------------------------------------------- |
| A1  | One deployment serves many institutions; students may also work without one.                                                |
| A2  | Initial scale is up to about 10,000 users and a few hundred concurrent.                                                     |
| A3  | The project must be self-hostable with `docker compose up` and deployable to Vercel.                                        |
| A4  | The app must be usable without any paid third-party key. AI, Google and GitHub features switch on when configured.          |
| A5  | No payment processing. The pricing section is informational.                                                                |
| A6  | "Version control" means revision history for documents, diagrams and files, plus a repository link. It is not a Git server. |

## 2. Style: modular monolith plus one worker

```mermaid
flowchart LR
  B[Browser] -->|HTTPS| W[Next.js app<br/>RSC, Server Actions, REST]
  W --> S[Feature services<br/>policies and rules]
  S --> R[Repositories]
  R --> DB[(PostgreSQL)]
  S --> ST[Storage port<br/>UploadThing or S3]
  S --> AI[AI port<br/>configurable provider]
  S --> M[Mail port<br/>SMTP or Resend]
  S -->|enqueue| DB
  J[Worker<br/>exports, reminders,<br/>recurrence, calendar sync] --> DB
  J --> ST
  J --> M
```

Microservices were rejected: one small team, one database, strongly related data,
and contributors who need to run the whole system on a laptop.

The queue lives in PostgreSQL (pg-boss), so no Redis is required. Under Docker the
worker is a long-running process. Vercel has no such process, so a scheduled
endpoint (protected by a secret) drains the same queue. Exports there are bounded
by the function time limit.

## 3. Technology decisions

| Area                 | Decision                                                                                      | Reason                                                                                                                                         |
| -------------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework            | **Next.js 16** (spec said 15)                                                                 | 15 is in maintenance only and, per recent secondary sources, loses security fixes on 31 Jan 2027. Confirm against the official support policy. |
| Auth                 | **Better Auth** (spec said NextAuth/Auth.js)                                                  | See ADR-1.                                                                                                                                     |
| ORM                  | Prisma 7 stable, pinned                                                                       | Release candidates of the next major are excluded.                                                                                             |
| Language             | TypeScript, strict, version pinned to one the lint and Next tooling support                   |                                                                                                                                                |
| UI                   | Tailwind CSS v4, shadcn/ui, Lucide, Framer Motion                                             | As specified.                                                                                                                                  |
| Data on client       | Server Components for reads; React Query only for kanban, chat, notifications and job polling | Avoids two caches for the same data.                                                                                                           |
| Forms and validation | React Hook Form + Zod, one schema shared by client and server                                 |                                                                                                                                                |
| Rich text            | Tiptap, stored as JSON                                                                        | No raw HTML is stored.                                                                                                                         |
| Diagrams             | Mermaid source, rendered and exported (SVG, PNG, PDF) in the browser                          | See ADR-3.                                                                                                                                     |
| Export               | `docx`, `@react-pdf/renderer`, `pptxgenjs`                                                    | No headless Chromium, so it runs in small containers.                                                                                          |
| Search               | PostgreSQL full-text search and `pg_trgm`                                                     | A search engine is not justified at this scale.                                                                                                |
| Tests                | Vitest, Testing Library, real PostgreSQL for integration, Playwright with axe                 |                                                                                                                                                |

### ADR-1: authentication library

|                                         | Better Auth (recommended)     | Auth.js v5                                                                      |
| --------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------- |
| Release state                           | Stable                        | Still beta; maintainers now sit under Better Auth                               |
| Email and password, verification, reset | Built in                      | Mostly hand-written; password login cannot use database sessions out of the box |
| Two-factor (TOTP, backup codes)         | Plugin                        | Hand-written                                                                    |
| List and revoke sessions                | Built in                      | Hand-written                                                                    |
| Cost of choosing it                     | Departs from the written spec | A large amount of custom security code to own                                   |

Rejected alternative: a hosted provider, which breaks self-hosting (A3, A4).
If Auth.js is a hard requirement, the identity tables and Phase 2 plan change.

Accepted. Better Auth asks for a second factor only on password sign-in, so a
session hook refuses every other session-creating path for users who have two-factor
authentication on. The allowed paths are listed in `src/server/auth/session-policy.ts`;
review that list when adding a sign-in method.

### ADR-2: realtime

Start with polling through React Query for chat and notifications, behind a
transport interface. It works on both deployment targets. Server-sent events or
WebSockets can replace it when measurements justify the extra infrastructure.

### ADR-3: diagrams

Mermaid covers sequence, class, ER, flowchart and architecture diagrams. It has no
native UML use case or activity notation, so those two are generated as styled
flowcharts. Strict UML would need PlantUML, which means a Java service or sending
student data to a third party.

### ADR-4: AI and academic integrity

- A provider interface hides the vendor. The operator or user supplies the key.
- Without a key, generators produce structured outlines from project data.
- The model must not invent references, test results or measurements. References
  come from user entry or a verified scholarly lookup; results and testing sections
  are built from data the student enters.
- Every section records its origin (`USER`, `TEMPLATE`, `AI`) and AI text is a
  suggestion the student accepts.
- Usage is metered per user with quotas.

## 4. Layering

```
app/ (routing only)  ->  features/*/actions, api  ->  service  ->  repository  ->  Prisma
                                                        |
                                                      policy (authorisation)
```

Rules, enforced by lint:

- `app/` holds routing and composition, not business logic.
- Only repositories import Prisma.
- A feature is used through its `index.ts`; no deep imports across features.
- Server Actions and REST handlers call the same service, so rules exist once.
- Repository functions take a scope (`projectId` or `institutionId`) as a required
  argument.

## 5. Folder structure

Folders appear as their phase is built.

```
student-project-hub/
├── .github/                 workflows, issue and PR templates
├── docs/                    architecture, database, API, deployment
├── prisma/                  schema, migrations, seed
├── public/                  static assets, illustrations
├── src/
│   ├── app/
│   │   ├── (marketing)/     landing, pricing, contact
│   │   ├── (auth)/          sign-in, sign-up, reset, verify, 2FA
│   │   ├── (app)/           dashboard, projects/[slug]/..., settings
│   │   ├── admin/
│   │   └── api/             auth, v1 REST, uploads, cron, health
│   ├── features/
│   │   ├── auth/  profile/  institutions/  projects/  tasks/
│   │   ├── documents/  presentations/  diagrams/  viva/
│   │   ├── collaboration/  files/  calendar/  notifications/
│   │   └── ai/  search/  analytics/  admin/  marketing/
│   │        each: components/ actions/ server/{service,repository,policy}
│   │              schemas.ts types.ts index.ts
│   ├── components/          ui/ (shadcn), layout/, feedback/
│   ├── server/              db, auth, env, logger, rate-limit, errors
│   │   └── adapters/        storage, mail, ai, queue
│   ├── lib/                 framework-free utilities
│   └── styles/
├── worker/                  job consumer entry point
├── tests/                   integration/, e2e/ (unit tests sit beside code)
├── docker/  docker-compose.yml  Dockerfile
└── README.md  LICENSE  CONTRIBUTING.md  CODE_OF_CONDUCT.md  CHANGELOG.md
```

## 6. Request flow (example: move a task)

1. The kanban board updates optimistically and calls a Server Action.
2. The action resolves the session and validates input with Zod.
3. The service loads membership and asks the policy whether this role may move it.
4. The repository updates the row where `id`, `projectId` and `version` match.
5. Activity and notification rows are written in the same transaction.
6. A version mismatch returns a conflict; the board rolls back and refetches.

As built in Phase 6:

- Optimistic updates use React's `useOptimistic`; React Query was not needed.
- Edits carry the `version`; moves do not, and are serialised by a lock on the project row.
- Card ranks are compared by character code in the application, not by database collation.
- A repeating task creates its next occurrence when it is completed, because the
  worker does not exist yet.

## 7. API

- Server Actions for the web UI.
- Versioned REST under `/api/v1` for external clients, with OpenAPI generated from
  the Zod schemas, cursor pagination and one error shape:
  `{ "error": { "code", "message", "details", "requestId" } }`.
- Idempotency keys on create and export endpoints.

## 8. Security

Trust boundaries: browser to app, app to database, app to third parties
(storage, mail, AI, Google), scheduler to cron endpoint.

| Threat                                   | Control                                                                                             | Verified by                          |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------ |
| Reading another project by ID (IDOR)     | Policy check in every service; scoped repositories; not-found instead of forbidden                  | Negative tests per resource and role |
| Relying on middleware for access control | Middleware only redirects; services authorise                                                       | Direct-call tests                    |
| Role escalation through input            | Explicit Zod input schemas; roles changed by dedicated actions                                      | Tests                                |
| CSRF                                     | SameSite, HttpOnly, Secure cookies; origin checks on actions and REST mutations                     | Cross-origin tests                   |
| XSS through rich text or diagrams        | JSON content, allow-listed rendering, Mermaid strict mode, nonce-based CSP                          | Payload tests                        |
| Brute force and enumeration              | Database-backed rate limits, uniform auth responses                                                 | Tests                                |
| Malicious uploads                        | Type and size allow-list, random keys, private objects, short-lived URLs, authorised download route | Tests                                |
| Stolen tokens in the database            | Invitation tokens hashed; calendar refresh tokens and stored AI keys encrypted                      | Review                               |
| Prompt injection through project content | Model output is untrusted text; the assistant has no privileged tools                               | Review                               |
| SSRF                                     | No server fetch of user-supplied URLs                                                               | Review                               |

Open item: private files in UploadThing may depend on the plan in use. The S3
adapter (MinIO in Docker) covers self-hosting. Confirm in the files phase.

## 9. Performance, reliability, operations

- Server Components and streaming with Suspense skeletons; lazy-load charts,
  editor and Mermaid.
- Cursor pagination on every list. Per-user data is never shared-cached.
- Structured logs with request IDs, `/api/health`, job retries with backoff, and
  idempotent jobs (unique keys for recurrence, reminders and notifications).
- Migrations run as a separate release step. Backups are covered in the deployment guide.
- Targets to measure, not yet measured: LCP under 2.5 s, WCAG 2.1 AA.

## 10. Testing and CI

Each phase ships with its own tests. CI runs format, lint, typecheck, unit,
integration (PostgreSQL service), build, Playwright smoke and dependency audit.

## Sources

- [Auth.js is now part of Better Auth](https://better-auth.com/blog/authjs-joins-better-auth)
- [Next.js 15 end of life](https://docs.pantheon.io/nextjs/nextjs-15-EOL)
