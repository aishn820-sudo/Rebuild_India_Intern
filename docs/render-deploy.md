# Deploying to Render

This project is configured as a single **Render Web Service** where Express serves both `/api/*` and the built React app (`frontend/dist`).

## Steps to Deploy on Render
1. Push your repository to GitHub.
2. In the Render Dashboard, click **New +** -> **Blueprint** (to use `render.yaml`) or **Web Service** and connect your GitHub repo.
3. If creating a Web Service manually, use:
   - **Build Command:** `npm run render:build`
   - **Start Command:** `npm start`
   - **Environment Variables:**
     - `NODE_ENV=production`
     - `DATABASE_URL=file:./dev.db`
     - `JWT_SECRET=<your-long-random-secret>`
     - `JWT_EXPIRES_IN=12h`
     - `MAX_FILE_SIZE_MB=10`
     - `UPLOAD_DIR=uploads`
4. **Database Persistence Note:**
   - Render's free tier uses an ephemeral filesystem, meaning SQLite data resets on redeploy or spin-down.
   - To persist `dev.db` and `uploads/` permanently on Render, attach a **Render Disk** (paid plan) or run `npx prisma migrate deploy && npm run db:seed` during build (already included in `npm run render:build`).
