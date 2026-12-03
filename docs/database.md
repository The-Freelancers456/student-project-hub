# Database design

PostgreSQL through Prisma. Full definition: [`prisma/schema.prisma`](../prisma/schema.prisma).

## Core relationships

```mermaid
erDiagram
  Institution ||--o{ Department : has
  Institution ||--o{ InstitutionMember : has
  User ||--o{ InstitutionMember : joins
  User ||--o{ ProjectMember : joins
  Project ||--o{ ProjectMember : has
  Department |o--o{ Project : groups
  Project ||--o{ Milestone : plans
  Project ||--o{ Task : contains
  Milestone |o--o{ Task : groups
  Task ||--o{ TaskAssignee : assigned
  Task ||--o{ ChecklistItem : has
  Task ||--o{ Comment : discussed
  Project ||--o{ FileAsset : stores
  FileAsset ||--o{ FileVersion : versioned
  Project ||--o{ Document : writes
  Document ||--o{ DocumentSection : has
  DocumentSection ||--o{ DocumentRevision : versioned
  Project ||--o{ Presentation : presents
  Project ||--o{ Diagram : draws
  Project ||--o{ VivaSet : prepares
  Project ||--o{ Channel : chats
  Project ||--o{ Event : schedules
  Project ||--o{ ActivityLog : records
```

## Decisions

| Topic              | Choice                                        | Why                              | Cost                                                   |
| ------------------ | --------------------------------------------- | -------------------------------- | ------------------------------------------------------ |
| Tenancy            | Shared schema; access through membership      | Simple to operate and self-host  | Isolation depends on policy checks, so they are tested |
| Guide              | A `ProjectMember` with role `GUIDE`           | One authorisation path           | "Exactly one primary guide" is a service rule          |
| Roles              | Platform, institution and project roles       | They answer different questions  | Policy code combines them                              |
| Comments, mentions | Nullable foreign keys plus a CHECK constraint | Keeps referential integrity      | A new comment target needs a migration                 |
| Activity vs audit  | Two tables                                    | Different audience and retention | Some events are written twice                          |
| Rich content       | JSON plus a `plainText` column                | Safe rendering and searchable    | Plain text is updated on each save                     |
| Card order         | Fractional `rank` string                      | A move updates one row           | Needs a ranking helper                                 |
| Concurrent edits   | `version` column                              | No silent overwrites             | Clients handle conflicts                               |
| Recycle bin        | `deletedAt`, purged by the worker             | Recoverable deletes              | Repositories must filter it                            |

## Indexing

Composite indexes follow the real list queries, for example
`Task(projectId, status, rank)` and `Notification(userId, readAt, createdAt)`.

## Added in SQL migrations (Prisma schema cannot express them)

The CHECK constraints are in the initial migration. The search and partial indexes
arrive with the features that query them.

- CHECK: exactly one target on `Comment` and on `Mention`.
- CHECK: `Event.endsAt >= Event.startsAt`.
- `pg_trgm` and full-text GIN indexes for global search over projects, tasks,
  notes, files and users.
- Partial indexes on rows where `deletedAt IS NULL`.

## Growth

`ActivityLog`, `AuditLog`, `Message` and `Notification` grow fastest. Retention
jobs come first; time partitioning only if measurements call for it.
