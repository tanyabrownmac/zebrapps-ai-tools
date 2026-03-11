## ai-tools

Web app with two areas:
- **Public site**: browse/search AI tools, view tool details, outbound click tracking
- **Admin panel**: Google login + allowlist authorization, tool CRUD, AI draft flow (Anthropic), basic analytics

## Getting Started

### 1) Install

```bash
npm install
```

### 2) Configure env

Copy `.env.example` to `.env` and fill in:
- **Database**: `DATABASE_URL` (Postgres)
- **Auth**: `AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- **Admin allowlist seed**: `ADMIN_EMAILS`
- **AI drafts**: `ANTHROPIC_API_KEY`
- **Image uploads**: `BLOB_READ_WRITE_TOKEN` (Vercel Blob)

### 3) Setup database

```bash
npx prisma migrate dev
npm run db:seed
```

### 4) Run dev server

```bash
npm run dev
```

Open `http://localhost:3000`.

## Notes

- **Admin access**: only emails in `AdminAllowlistEmail` can access `/admin` (Google OAuth required).
- **New tools**: created via manual or AI flow are **Hidden by default** and must be explicitly published.
- **Publishing requirements**: the publish toggle enforces minimum completeness (incl. usage guide with ≥5 steps).

## Deploying to Vercel

### Prerequisites

1. A GitHub repository containing this code
2. A Vercel account (https://vercel.com)
3. A PostgreSQL database (Neon, Supabase, or Vercel Postgres recommended)
4. Google OAuth credentials (for admin authentication)
5. Anthropic API key (for AI tool drafting)
6. Vercel Blob storage (for image uploads)

### Deployment Steps

1. **Push your code to GitHub**
   ```bash
   git add .
   git commit -m "Prepare for deployment"
   git push origin main
   ```

2. **Import project in Vercel**
   - Visit https://vercel.com/new
   - Import your GitHub repository
   - Vercel will auto-detect Next.js settings

3. **Configure Environment Variables**

   Add the following environment variables in Vercel Project Settings → Environment Variables:

   ```
   DATABASE_URL=postgresql://...
   DIRECT_URL=postgresql://...
   AUTH_SECRET=<generate with: openssl rand -base64 32>
   NEXTAUTH_URL=https://your-app.vercel.app
   GOOGLE_CLIENT_ID=<from Google Cloud Console>
   GOOGLE_CLIENT_SECRET=<from Google Cloud Console>
   ADMIN_EMAILS=your-email@example.com
   ANTHROPIC_API_KEY=sk-ant-...
   BLOB_READ_WRITE_TOKEN=<from Vercel Blob Storage>
   ```

4. **Setup Google OAuth**
   - Go to https://console.cloud.google.com
   - Create OAuth 2.0 credentials
   - Add authorized redirect URI: `https://your-app.vercel.app/api/auth/callback/google`
   - Copy Client ID and Client Secret to Vercel environment variables

5. **Setup Vercel Blob Storage**
   - In Vercel project: Storage → Create Database → Blob
   - Copy the `BLOB_READ_WRITE_TOKEN` to environment variables

6. **Run Database Migrations**

   After first deployment, run migrations using Vercel CLI:
   ```bash
   npm i -g vercel
   vercel login
   vercel link
   vercel env pull .env.local
   npx prisma migrate deploy
   npm run db:seed
   ```

7. **Deploy**
   - Vercel will automatically deploy on every push to `main`
   - First deployment URL will be provided
   - Configure custom domain in Project Settings → Domains (optional)

### Post-Deployment

- Access your site at the provided Vercel URL
- Login with Google using an email listed in `ADMIN_EMAILS`
- Start adding AI tools via the admin panel at `/admin`

### Troubleshooting

- **Build fails**: Check build logs in Vercel dashboard
- **Database errors**: Verify DATABASE_URL and DIRECT_URL are correct
- **Auth fails**: Ensure Google OAuth redirect URI matches your Vercel domain
- **Admin access denied**: Verify your email is in ADMIN_EMAILS and run `npm run db:seed`
