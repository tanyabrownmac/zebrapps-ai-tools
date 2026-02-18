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
