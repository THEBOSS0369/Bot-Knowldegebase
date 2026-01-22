# Quick Start Guide

## 1. OpenAI Model Selection

**Current Model:** `gpt-3.5-turbo-0125` (hardcoded in `supabase/functions/chat/index.ts` line 119)

If you add your OpenAI API key, it will automatically use **gpt-3.5-turbo-0125**. You don't need to select anything - it's already configured!

**Want to change the model?** Edit `supabase/functions/chat/index.ts` line 119:
```typescript
model: 'gpt-4',  // or 'gpt-4-turbo', 'gpt-3.5-turbo', etc.
```

**Popular options:**
- `gpt-3.5-turbo-0125` - Current (cheaper, fast)
- `gpt-4` - More capable but more expensive
- `gpt-4-turbo-preview` - Latest GPT-4 variant

## 2. Restarting After Closing Docker/Cursor

### Quick Restart Steps:

1. **Start Docker Desktop** (if not running)

2. **Start Supabase:**
   ```bash
   cd /Users/thebosspc/Coding/startup/replix/chatgpt-your-files
   npx supabase start
   ```
   ⚠️ **Note:** If Supabase was already running, this will just show the status. If containers stopped, it will restart them.

3. **Start Next.js Dev Server:**
   ```bash
   npm run dev
   ```

### If Supabase Containers Stopped:

If Docker was closed, Supabase containers might have stopped. Run:
```bash
npx supabase start
```

This will:
- Restart all containers
- Re-apply migrations (if needed)
- Show you the same URLs and keys

### Check Status Anytime:
```bash
npx supabase status
```

### Stop Everything:
```bash
npx supabase stop  # Stops Supabase containers
# Then Ctrl+C in terminal running npm run dev
```

## 3. About the Supabase Anon Key

**The anon key in your `.env.local` is YOUR LOCAL DEVELOPMENT KEY.**

It's **NOT** from someone else's project. Here's what it is:

- **Generated locally** when you run `npx supabase start`
- **Only works** with your local Supabase instance (http://127.0.0.1:54321)
- **Completely isolated** - no connection to cloud projects
- **Safe to commit** (it's a demo key that only works locally)

### The Key Structure:
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```
This is a JWT token that's automatically generated for local development.

### If You Want to Use Cloud Supabase Instead:

1. Create project at https://database.new
2. Link: `npx supabase link --project-ref=<your-project-id>`
3. Get your cloud keys from: https://supabase.com/dashboard/project/_/settings/api
4. Update `.env.local` with cloud URL and anon key
5. Push migrations: `npx supabase db push`

**For now, you're using local Supabase - which is perfect for development!**

---

## Summary

✅ **Model:** gpt-3.5-turbo-0125 (auto-selected, can change in code)  
✅ **Restart:** `npx supabase start` then `npm run dev`  
✅ **Anon Key:** Your local dev key (safe, isolated, yours)
