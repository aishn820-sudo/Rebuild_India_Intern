# Architecture Overview

- **Frontend:** React 18 SPA bundled with Vite, styled with Chakra UI. Role-based routing separates Intern views (`/dashboard`, `/work-log`, `/activities/new`, `/projects`, `/deliverables`, `/reports`, `/notifications`, `/profile`) from Director views (`/director`, `/director/interns`, `/director/activities`, `/director/deliverables`, `/director/admin`, `/director/settings`).
- **Backend:** Express.js REST API with JWT authentication (`Authorization: Bearer <token>`), Zod request validation, Multer file upload filtering (type & size), PDFKit for branded PDF reports, and centralized error handling.
- **Security:**
  - Passwords hashed with `bcryptjs` (12 salt rounds).
  - Intern isolation enforced server-side on all activity, project, deliverable, review, and attachment endpoints.
  - Audit trail (`AuditLog`) records logins, creations, edits, deletions, reviews, and user management actions.
