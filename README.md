# RIF WorkSpace — Rebuild India Foundation

**Rebuild India Foundation – Internship & Contribution Tracker**  
*Together We Will Rebuild India*

A full-stack, database-backed internship management, daily activity tracking, project/deliverable monitoring, and reporting platform built for Rebuild India Foundation.

## Technology Stack

- **Frontend:** React 18, Vite, Chakra UI, React Router, Recharts, Lucide React
- **Backend:** Node.js, Express.js, JWT, bcryptjs, Multer, Zod, PDFKit
- **Database:** SQLite via Prisma ORM (`server/prisma/dev.db`)

## Project Structure

```
F:\Rebuild_India_Intern_DailyPlan
├── frontend/               # React + Vite + Chakra UI SPA
│   └── src/
│       ├── components/     # Shared UI components (StatusBadge, EmptyState, ProtectedRoute)
│       ├── hooks/          # AuthContext & useAuth
│       ├── layouts/        # Responsive Deep Navy sidebar & top bar
│       ├── pages/          # Login, Intern pages, Director pages, Shared Reports & Notifications
│       ├── services/       # API client with JWT & file download support
│       ├── theme/          # Chakra UI theme (Navy, White, subtle Tricolour accents)
│       └── utils/          # Date and status formatters
├── server/                 # Express.js REST API + Prisma
│   ├── prisma/             # schema.prisma, migrations/, seed.js, dev.db
│   ├── src/
│   │   ├── middleware/     # JWT auth, role guard, Multer upload, error handler
│   │   ├── routes/         # auth, users, responsibilities, dashboard, activities, projects, deliverables, reports, notifications, attachments, auditLogs, reviews
│   │   ├── services/       # reportService, projectProgress
│   │   ├── utils/          # prisma, audit, notifications, pdfReport, setupDirector
│   │   ├── validators/     # Zod schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/              # Integration tests (node:test)
│   └── uploads/            # Controlled local file storage
├── docs/                   # Architecture, setup, and database documentation
├── .env.example
└── package.json
```

## Quick Start

1. **Install dependencies**
   ```powershell
   npm --prefix server install
   npm --prefix frontend install
   ```

2. **Configure environment**
   Copy `.env.example` to `server/.env` and set a strong `JWT_SECRET`.

3. **Run database migrations & seed official responsibilities**
   ```powershell
   cd server
   npx prisma migrate dev
   npm run db:seed
   ```

4. **Create the initial Executive Director account**
   ```powershell
   npm --prefix server run setup:director -- director@rebuildindia.org "Bharath GC" "YourSecurePassword"
   ```
   *(If no password is provided, a random one-time password is generated and printed once in the terminal.)*

5. **Run in development**
   ```powershell
   # Terminal 1 (Backend on :5000)
   npm run dev:server

   # Terminal 2 (Frontend on :5173)
   npm run dev:frontend
   ```

6. **Run tests**
   ```powershell
   npm test
   ```

7. **Production build & run**
   ```powershell
   npm run build
   $env:NODE_ENV="production"; npm start
   ```
