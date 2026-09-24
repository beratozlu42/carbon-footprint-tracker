# Supabase Setup

This folder contains the database schema and configuration for the carbon footprint tracker.

## Local Development (optional, requires Supabase CLI)

```bash
# 1. Install Supabase CLI (one time)
brew install supabase/tap/supabase

# 2. Start local Supabase stack
supabase start

# 3. Apply migrations against local or remote DB
supabase db push

# 4. Reset local DB and re-run all migrations
supabase db reset
```

## Remote Supabase Project

Migrations can be applied to the remote project linked via `supabase link`:

```bash
supabase link --project-ref xxlhhxhjbmmdbzgnybjm
supabase db push
```

Or, for the very first setup, you can copy the SQL from `migrations/00001_initial_schema.sql`
and run it inside the Supabase Dashboard SQL Editor.
