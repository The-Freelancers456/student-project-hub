# Student Project Hub

An open-source platform for managing a final-year academic project from idea to submission.

**Status: early development.** The landing page, accounts, dashboard, project management and tasks work today.
Files, collaboration, documents and the other features are planned in the [roadmap](docs/roadmap.md).

## What works now

- Email sign-up with verification, sign-in, and password reset
- Google and GitHub sign-in (when configured)
- Two-factor authentication with an authenticator app and backup codes
- Session list and revocation
- Student profile
- Light and dark themes
- Projects with team roles, email invitations, milestones, notes and history
- Tasks as a board, list, calendar or timeline, with assignees, priorities, due dates,
  repeats, checklists, comments and @mentions
- Dashboard with project progress, tasks, calendar, meetings, team and charts
- Landing page with contact form, double opt-in newsletter, privacy page and SEO metadata

## Run it locally

Requires Node.js 22.12 or newer and PostgreSQL 16.

```bash
npm ci
cp .env.example .env          # set DATABASE_URL and BETTER_AUTH_SECRET
npm run db:deploy             # create the tables
npm run dev                   # http://localhost:3000
```

With the default `MAIL_TRANSPORT=console`, verification and reset links are printed
in the terminal.

To see the dashboard with sample data, sign up, then run
`npm run db:demo -- you@example.com` (add `--remove` to delete it). Development only.

## Run it with Docker

```bash
export POSTGRES_PASSWORD="$(openssl rand -hex 16)"
export BETTER_AUTH_SECRET="$(openssl rand -hex 32)"
docker compose up --build
```

The app is at `http://localhost:3000` and captured email at `http://localhost:8025`.
Keep both values (for example in a `.env` file): the database volume remembers the
first password. `docker compose down` stops the stack; adding `-v` also deletes the data.

## Environment variables

[`.env.example`](.env.example) lists every variable.

| Variable                                   | Required   | Purpose                               |
| ------------------------------------------ | ---------- | ------------------------------------- |
| `DATABASE_URL`                             | yes        | PostgreSQL connection string          |
| `BETTER_AUTH_SECRET`                       | yes        | Signing and encryption key, 32+ chars |
| `BETTER_AUTH_URL`                          | yes        | Public URL of the app                 |
| `MAIL_TRANSPORT`, `SMTP_URL`, `MAIL_FROM`  | production | Email delivery                        |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | no         | Google sign-in                        |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | no         | GitHub sign-in                        |
| `CLIENT_IP_HEADER`                         | production | Header carrying the real client IP    |
| `CONTACT_INBOX`                            | no         | Receives contact form messages        |

OAuth redirect URLs: `<BETTER_AUTH_URL>/api/auth/callback/google` and
`<BETTER_AUTH_URL>/api/auth/callback/github`.

Changing `BETTER_AUTH_SECRET` signs everyone out and makes stored two-factor secrets
unreadable.

## Deploy to Vercel

1. Create a PostgreSQL database.
2. Import the repository and set the variables above, with `MAIL_TRANSPORT=smtp`.
3. Run `npm run db:deploy` against that database before the first release and after
   each release that adds a migration.

Contact messages are always stored in the database. Set `CONTACT_INBOX` to also receive
them by email. The newsletter collects confirmed subscribers; sending issues is not built.

## Project roles

| Role     | Can                                                                      |
| -------- | ------------------------------------------------------------------------ |
| Owner    | Everything, including deleting the project and changing any role         |
| Leader   | Edit the project, manage members and reviewers, moderate notes and tasks |
| Member   | View, write notes, create and edit tasks, comment                        |
| Guide    | View, write notes, comment, set the status and manage milestones (one)   |
| Reviewer | View only                                                                |

A task can be deleted by its creator, an owner or a leader. Owners and leaders can
remove any comment. A project has at most one guide.

Invitations are accepted only by an account with the invited, verified email address.

## Security notes

- Rate limits are keyed on the client IP. Run behind a proxy that **overwrites**
  `CLIENT_IP_HEADER`; otherwise a client can forge it.
- Accounts with two-factor authentication must sign in with email and password.
  Social sign-in is refused for them, because it would skip the second factor.

## Development

| Command                    | Does                                                                      |
| -------------------------- | ------------------------------------------------------------------------- |
| `npm run check`            | Format check, lint, typecheck, unit tests                                 |
| `npm run test:integration` | Tests against PostgreSQL                                                  |
| `npm run test:e2e`         | Browser and accessibility tests (`npx playwright install chromium` first) |

Browser tests use port 3100; set `E2E_PORT` if it is taken.

Integration and browser tests use a separate database whose name ends in `_test`
(`TEST_DATABASE_URL`, or your database name plus `_test`). Create it, then run
`DATABASE_URL=<test database URL> npm run db:deploy`.

## Documentation

- [Architecture](docs/architecture.md)
- [Database design](docs/database.md)
- [Roadmap](docs/roadmap.md)

## License

[MIT](LICENSE)
