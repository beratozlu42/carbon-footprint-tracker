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

Apply migrations in order so upgrades to the existing activity, factor, and habit tables are
included. Do not apply only the initial schema to an existing project.

## Emission estimates

The shared factors currently seeded in the initial migration are rough estimates. Their
stored source labels, units, and descriptions are shown with activity choices; verify the
underlying sources and scope before making scientific claims or adding new factors.
An activity calculation is reproducible from its stored quantity, unit, and
`factor_kg_co2e` snapshot. Updates to a factor do not recalculate existing activity logs.

Values are estimates in kilograms of carbon-dioxide equivalent (kg CO₂e), not direct
measurements. In particular, the walking and cycling factors represent zero direct
tailpipe emissions only and do not claim zero lifecycle emissions. Spend-based shopping
factors are rough proxies rather than product-specific measurements.

The activity tracking migrations add optional factor geography/reference/boundary metadata
and snapshot it on new activity and habit records where available. Existing factor rows are
not assigned unverified metadata. Routine habits use effective dates and saved factor
snapshots; a new or edited routine starts the following day. Less uses half the configured
quantity, More uses 1.5 times the quantity, Normal uses the configured quantity, and None
uses zero. These are explicit estimation presets. Saved routine adjustments replace that
date's routine estimate, while separate manual activities are additive.

Before applying the recurring-habit migration to a database with existing activity data,
check for duplicate routine rows because it adds a unique `(habit_id, log_date)` index:

```sql
select habit_id, log_date, count(*)
from public.activity_logs
where habit_id is not null
group by habit_id, log_date
having count(*) > 1;
```

Review any returned rows before resolving them; the migration intentionally does not delete
or merge historical data automatically.

The progress view does not scale incomplete weeks. In a week that contains new daily
activity entries or routine adjustments, those entries take precedence over older weekly
check-in estimates for that week to avoid double counting.

The yearly goal is managed in Profile settings. Dashboard monthly progress uses one twelfth
of that target and compares it with saved activity logs only; recurring forecasts are shown
separately in Progress. Category prompts are based on the latest recorded week and honor
the user's selected focus categories and recommendation style. They are explanatory prompts,
not guaranteed reduction advice.

## Optional Gemini activity input

The activity tracker can optionally send a user-written description to Google Gemini to
extract candidate activities. The user must acknowledge this data transfer, review and edit
each suggestion, resolve unsupported or ambiguous quantities, and confirm before anything
is saved. The server matches suggestions against the existing factor catalog and the normal
activity save flow calculates emissions deterministically. Gemini is never given factor
values and does not calculate CO₂e. Descriptions are not stored or logged by this feature.

Set `GEMINI_API_KEY` in the server's `.env.local` file. Do not use a `NEXT_PUBLIC_` prefix
or commit the key. `.env.example` contains only the variable names. `GEMINI_MODEL` is
optional and defaults to `gemini-3.8-flash`.

The extraction action requires an authenticated user and applies a best-effort limit of
eight requests per minute per user in each server process, with a 2,000-character input
limit and at most ten extracted activities. This in-memory limit does not coordinate across
multiple server instances; production deployments that need a global limit should use a
shared rate-limit store. Provider errors and quota limits are reported without logging the
description or API key.

Unit mismatches are not converted automatically. For example, a food amount described as
portions cannot be treated as kilograms, and appliance hours cannot be treated as kWh unless
the user supplies a supported quantity in the factor's displayed unit. AI food extraction may
suggest a clearly labeled standard gram estimate or plausible meal components; users can edit
or remove each suggestion before saving. Non-food quantities are not estimated. No database
changes are required.
