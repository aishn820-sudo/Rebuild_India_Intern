# Database Schema (`server/prisma/schema.prisma`)

SQLite database stored at `server/prisma/dev.db` via Prisma ORM.

## Models
1. **User** — Interns and Directors (`role`: `INTERN` | `DIRECTOR`), designation, reporting line, active status.
2. **Responsibility** — Seeded with the 5 official Rebuild India Foundation internship categories.
3. **Project** — Projects linked to a Responsibility, with status, priority, dates, and auto-calculated or manually overridden progress.
4. **ProjectAssignment** — Many-to-many assignment of interns to projects.
5. **Activity** — Daily work entries belonging to an intern and responsibility, optionally linked to a project.
6. **Deliverable** — Work outputs submitted for Director review (`NOT_SUBMITTED`, `SUBMITTED`, `UNDER_REVIEW`, `APPROVED`, `CHANGES_REQUESTED`).
7. **Attachment** — Metadata for files stored in `server/uploads/` linked to activities or deliverables.
8. **Review** — Preserves full historical Director review decisions and feedback comments.
9. **Notification** — Internal unread/read notifications for interns and directors.
10. **AuditLog** — Immutable trail of actions across entities.
