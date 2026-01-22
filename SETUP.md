# Project Setup Guide

## Prerequisites

- **Docker Desktop** - Must be installed and running for local Supabase development
- **Node.js 18+** - Already installed ✓
- **npm** - Already installed ✓

## Setup Steps

### 1. Install Dependencies ✅
Dependencies have been installed successfully.

### 2. Start Docker Desktop
**IMPORTANT:** You need to start Docker Desktop before proceeding.

1. Open Docker Desktop application
2. Wait for it to fully start (Docker icon in menu bar should be green/active)

### 3. Start Supabase Locally

Once Docker is running, execute:

```bash
npx supabase start
```

This will:
- Start all Supabase services in Docker containers
- Create local database
- Set up storage buckets
- Start Edge Functions runtime

### 4. Create Environment File

After Supabase starts, create `.env.local` file in the project root:

```bash
npx supabase status -o env \
  --override-name api.url=NEXT_PUBLIC_SUPABASE_URL \
  --override-name auth.anon_key=NEXT_PUBLIC_SUPABASE_ANON_KEY |
    grep NEXT_PUBLIC > .env.local
```

Or manually create `.env.local` with:

```env
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key-from-supabase-status>
```

### 5. Run Database Migrations

```bash
npx supabase migration up
```

### 6. Set Up Edge Function Secrets (Optional)

If you want to use the chat functionality, you'll need an OpenAI API key:

```bash
# For local development, create supabase/functions/.env
echo "OPENAI_API_KEY=your-openai-api-key-here" > supabase/functions/.env
```

### 7. Start Edge Functions (Optional)

In a separate terminal:

```bash
npx supabase functions serve
```

### 8. Start Next.js Development Server

```bash
npm run dev
```

The app will be available at `http://localhost:3000`

## Alternative: Cloud Setup

If you prefer to use Supabase Cloud instead of local development:

1. Create a project at https://database.new
2. Link your CLI: `npx supabase link --project-ref=<project-id>`
3. Push migrations: `npx supabase db push`
4. Deploy functions: `npx supabase functions deploy`
5. Set secrets: `npx supabase secrets set OPENAI_API_KEY=<your-key>`
6. Create `.env.local` with your cloud project's URL and anon key

## Troubleshooting

- **Docker not running**: Start Docker Desktop and wait for it to fully initialize
- **Port conflicts**: Make sure ports 3000, 54321-54329 are available
- **Migration errors**: Try `npx supabase db reset` to reset the database
