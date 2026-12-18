# Setup & Deployment Guide

## Prerequisites
- Node.js v20+ (tested on v22.23.2)
- npm v10+

## Environment Variables (`server/.env`)
- `PORT=5000`
- `NODE_ENV=development` (set to `production` in production so Express serves `frontend/dist`)
- `CLIENT_URL=http://localhost:5173`
- `DATABASE_URL="file:./dev.db"`
- `JWT_SECRET` — strong random secret (at least 32 characters)
- `JWT_EXPIRES_IN="12h"`
- `MAX_FILE_SIZE_MB=10`
- `UPLOAD_DIR="uploads"`

## Initial Director & Intern Provisioning
Public self-registration is disabled for security.
1. Run `npm --prefix server run setup:director -- <email> "<Name>" "<Password>"` to create or update the Executive Director account.
2. Log in as the Director and open **Administration** in the sidebar to create Intern accounts.

## SQLite Backup Instructions
- The database lives at `server/prisma/dev.db` and uploaded files live in `server/uploads/`.
- To back up cleanly, stop the server (or use SQLite `.backup`) and copy both `server/prisma/dev.db` and `server/uploads/` to a secure backup location.
