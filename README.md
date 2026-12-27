# Carbon Footprint Tracker

A Next.js application for estimating, understanding, and reducing a personal carbon footprint. It combines a quick guest calculator with authenticated activity tracking, recurring habits, home-energy estimates, statistics, and personalized progress suggestions.

## Features

- **Quick carbon calculator:** Estimate a weekly footprint across transport, energy, food, travel, and shopping without signing in.
- **Initial assessment wizard:** Capture a baseline and set tracking preferences.
- **Daily and weekly activities:** Add, edit, and remove manual activity logs.
- **Recurring habits:** Create routines and apply less, normal, more, or none adjustments while preserving historical emissions.
- **Home energy tracking:** Record completed weekly or monthly electricity and heating periods and distribute household emissions fairly over a household member's historical dates.
- **Dashboard and progress:** View category totals, recent activity, trends, yearly goal progress, and deterministic reduction suggestions.
- **Supabase authentication:** Sign in and keep personal records isolated through Row-Level Security.
- **Optional Gemini input:** Extract candidate activities from a natural-language description. Suggestions remain user-reviewed and emissions are calculated locally with stored factors.

All figures are estimates in kilograms of carbon-dioxide equivalent (kg CO₂e), not direct measurements.

## Tech Stack

- Next.js 16 with the App Router
- React 19 and TypeScript
- Tailwind CSS 4
- Supabase (Postgres, Auth, and Row-Level Security)
- Google Gemini API for optional AI-assisted activity input
- Zod for input validation
- Node.js test runner

## Prerequisites

- Node.js 20 or newer
- npm
- A Supabase project
- Optional: Supabase CLI for local database development
- Optional: A Google Gemini API key

## Local Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` in the project root:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key

   # Optional: enables natural-language activity extraction
   GEMINI_API_KEY=your_gemini_api_key
   GEMINI_MODEL=gemini-3.8-flash
   ```

   `NEXT_PUBLIC_SUPABASE_ANON_KEY` is also accepted as a fallback for the Supabase browser key. Keep `GEMINI_API_KEY` server-only and never add a `NEXT_PUBLIC_` prefix.

3. Apply the Supabase migrations to the linked project:

   ```bash
   supabase login
   supabase link --project-ref your-project-ref
   supabase db push
   ```

   See [supabase/README.md](supabase/README.md) for local Supabase setup, migration guidance, emission-factor notes, and home-energy behavior.

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000).

## Available Commands

```bash
npm run dev      # Start the Next.js development server
npm run build    # Create a production build
npm run start    # Serve the production build
npm run lint     # Run ESLint
npm test         # Run the Node.js test suite
```

## Project Structure

```text
app/                 Next.js routes and layouts
components/          Reusable and page-specific UI components
lib/                 Calculation, auth, AI, preference, and utility logic
services/            Server-side data access and application actions
supabase/migrations/ Database schema and seed migrations
tests/               Focused Node.js test files
public/              Static images and logos
```

## Database and Privacy

Supabase Auth identifies users, and application tables use Row-Level Security so users can manage only their own profiles and records. Shared emission factors are readable by all users, while custom factors are owned by the user who creates them.

Activity entries store the factor, unit, quantity, and factor snapshot used for the calculation. Updating an emission factor does not rewrite previously saved historical records.

Natural-language descriptions are sent to Gemini only after the user acknowledges the transfer. The description is not stored or logged by the extraction feature, and candidates must be reviewed and confirmed before saving. Gemini does not calculate CO₂e or receive emission-factor values. The core application and calculator work without Gemini.

## Emission Estimates

Calculations use:

```text
emissions (kg CO₂e) = quantity × factor (kg CO₂e per unit)
```

Walking and cycling factors represent direct operational emissions and do not claim zero lifecycle emissions. Shopping and other proxy factors may be less precise than category-specific measurements. Review [supabase/README.md](supabase/README.md) before publishing or relying on scientific claims.

## Deployment

Build the application and verify it locally before deployment:

```bash
npm run lint
npm test
npm run build
npm run start
```

Deploy with the production environment variables configured in the hosting provider. Ensure the Supabase project is reachable from the deployment and that all migrations are applied.
