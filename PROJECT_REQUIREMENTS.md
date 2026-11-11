# Personal Carbon Footprint Tracker --- AI Agent Requirements

## 1. Purpose

Use this document as project context before making changes. The goal is
to make the Personal Carbon Footprint Tracker more useful and specific
without making everyday tracking tiring.

**Before coding:** inspect the existing codebase, database schema, and
UI. Reuse and extend working components. Do not rewrite existing
features or redesign the whole application without a clear reason.

## 2. Product vision

Build a web application that helps individuals estimate, understand, and
reduce their personal carbon footprint.

The application should support: - Multiple specific activities across
several emission categories. - Transparent calculations using documented
emission factors. - Recurring habits and quick daily adjustments. -
Statistics, trends, and personal goals. - Low-effort tracking.

Results are estimates, not direct measurements of a person's exact
emissions. Communicate this clearly.

**Main UX principle: detailed setup once, lightweight tracking
afterwards.** Users should not answer the same broad questionnaire every
day.

## 3. Preserve the existing Calculator Wizard

Do not remove or unnecessarily redesign the existing Calculator Wizard.

Keep its current pattern: - Three common predefined options per
category. - A `Custom` option. - Predefined options use documented
default assumptions. - Custom allows more specific user input. - All
choices produce compatible structured activity data for the calculation
system.

Example transportation options: - I mainly walk or cycle. - I mainly use
a car. - I mainly use public transport. - Custom.

The wizard is primarily for initial setup and baseline estimation. It is
not the daily check-in. Keep it concise.

## 4. Expand the five main categories into specific activities

The following is a proposed catalogue. Adapt it to the existing
implementation. Do not add activities if suitable input definitions or
reliable emission factors are unavailable.

### Transportation

Possible activities: - Walking, cycling, bus, tram, metro, train. -
Petrol, diesel, hybrid, and electric cars. - Motorcycle, taxi, and
ride-hailing.

Possible inputs: distance, unit, transport/vehicle type, passengers
where relevant, and frequency for recurring habits.

Examples: bus --- 8 km; petrol car --- 15 km; bicycle --- 5 km.

Define the calculation boundary for walking and cycling. Do not imply
their full lifecycle emissions are zero merely because direct
operational emissions are zero.

### Food

Possible activities: - Beef, pork, chicken, fish/seafood. - Dairy
products and eggs. - Vegetables and fruit. - Plant-based meals. - Food
waste.

Possible inputs: meal/food type, portion size, number of portions, and
frequency. Prefer understandable portion choices (small, regular, large)
over requiring users to know exact weights. Explain assumptions and
uncertainty.

### Home energy

Possible activities: - Electricity, natural gas, heating, hot water, air
conditioning.

Possible inputs: kWh where known, energy source, usage duration/level,
household size or allocation method. Do not demand information users are
unlikely to know. Document assumptions for low/average/high estimates
and explain how shared household energy is allocated.

### Travel and flights

Possible activities: - Domestic/international flights. - Train journeys
and long-distance buses. - Car rental. - Hotels or other accommodation.

Possible inputs: origin/destination or distance, travel mode, number of
journeys, accommodation type, and nights. These are event-based
activities, not daily questions. Avoid double-counting with everyday
transportation.

### Shopping and consumption

Possible activities: - Clothing, shoes, electronics, furniture. -
Personal care and household products. - Second-hand purchases.

Possible inputs: product category, quantity/frequency, product type, and
price only if a documented spend-based factor is used. Spend-based
estimates are rough proxies and must be labelled as such. Prefer
category-specific factors when reliable data exists.

## 5. Activity-based daily tracking

Move the daily experience away from a fixed five-question questionnaire
toward an activity-based tracker.

A possible daily screen: 1. Show the selected date and activities
recorded for that day. 2. Show recurring habits or the estimated
routine. 3. Allow quick adjustments to recurring habits. 4. Provide an
`Add activity` action. 5. Allow multiple activities per day. 6. Show
each activity's estimated emissions and the daily total. 7. Allow users
to edit and delete their entries.

Illustrative activity list: - Bus --- 8 km. - Walking --- 2 km. -
Chicken meal --- 1 regular portion. - Electricity --- estimated daily
share.

Do not hardcode these examples as user data.

When adding an activity, ask only for fields relevant to the selected
activity. Show clear units, sensible defaults, validation, and optional
detailed inputs where practical.

## 6. Recurring habits and quick adjustments

Users may define normal routines during initial setup, for example: -
Bus commute five days per week. - Beef meals twice per week. - Regular
car commute.

Use these habits as a baseline. Users should be able to adjust them
with: - `Less` - `Normal` - `More` - `None`

Define consistently what each control means for each habit. Use
documented quantities or assumptions; do not apply arbitrary unexplained
multipliers.

Users must also be able to add activities outside their normal routine.

**Historical data must remain stable.** Changing a recurring habit must
not silently rewrite past emissions. Use effective dates, versioning, or
saved calculation snapshots. Changes to future routines should affect
future estimates only.

Prevent double-counting between recurring estimates and manually added
activities. Make clear whether a manual entry replaces, adjusts, or adds
to a recurring estimate.

## 7. Dashboard and statistics

Consider: - Daily, weekly, and monthly estimated emissions. - Category
breakdown. - Trends over time and previous-period comparisons. - Most
significant activity types. - Goal progress. - Distinction between
manual entries and recurring estimates. - Tracking coverage, so
incomplete periods are not misleading.

Use charts where they improve understanding. Make date ranges and units
clear. Never present fabricated sample data as real user results.

## 8. Emission factors and calculation engine

Calculations must be deterministic and separate from AI.

Basic model:

`emissions_kg_co2e = activity_quantity × emission_factor`

The actual unit depends on the activity: per kilometre, kWh, portion,
meal, night, currency unit, etc.

Requirements: - Store factors in a structured database. - Store each
factor's unit and source. - Record geographical scope and reference year
when available. - Keep calculation logic in a reusable module/service. -
Validate compatibility between activity and factor units. - Store enough
information to explain and reproduce calculations. - Handle missing
factors explicitly; never invent values. - Where practical, save a
factor/calculation snapshot with each record so later factor updates do
not silently alter historical results.

Use CO2e consistently and explain that it expresses different greenhouse
gases in a common unit.

## 9. Optional AI-assisted input

AI is optional. It must not be the calculation engine.

Example: a user writes, "I took the bus for about 8 kilometres and ate a
chicken sandwich." AI may extract candidate structured activities. The
user reviews and confirms or edits them. The normal deterministic
calculation engine then uses stored emission factors.

AI must not invent emission factors or present unsupported CO2e values
as authoritative. For food descriptions without weights, it may suggest
standard portion estimates or decompose a composite meal into plausible
supported ingredients, but it must clearly label inferred ingredients and
estimated quantities. Users must be able to review, edit, or remove each
suggestion before it is saved.

For possible food photo assistance: - Treat recognition as an uncertain
suggestion. - Ask the user to confirm food and portion. - Explain that a
photo cannot reliably determine exact ingredients, weight, or
preparation.

The core app must work without AI. Consider cost and privacy. Never
expose secret API keys in client-side code.

## 10. User preferences

Initial setup may include a few optional preference questions. These
personalize the experience and are not calculation inputs.

Recommended first-version questions:

**Main goal** - Understand my footprint. - Reduce my footprint. - Track
my habits over time. - Reach sustainability goals.

**Preferred tracking effort** - As little as possible. - About one
minute a day. - I am happy to enter more details for better estimates.

**Recommendation style** - Quick tips. - Detailed explanations. - Small
weekly challenges. - No recommendations for now.

Keep these optional and editable in Settings. Store preferences
separately from habits and activity records.

## 11. Goals and recommendations

Where implemented, users may set simple goals, such as reducing
estimated emissions in a category.

Recommendations should be practical, relevant to recorded activities and
user preferences, and transparent about why they appear. Do not shame
users or present uncertain estimates as facts.

A small transparent rule-based recommendation system is sufficient
initially. Do not build a complex engine before core tracking works.

## 12. Suggested data model

Inspect the existing Supabase schema first. This is conceptual guidance,
not an instruction to create every table or rename existing ones.

Potential entities: - `profiles` --- profile/account settings. -
`user_preferences` --- onboarding and personalization. -
`emission_factors` --- values, units, sources, geography, reference
years. - `activity_types` --- categories and subcategories, if useful. -
`activities` or existing `activity_logs` --- user activities and
calculation snapshots. - `recurring_activities` --- baseline habits and
effective dates. - `goals` --- targets and progress.

The schema should support multiple activities per day, category-specific
input units, recurring habits, stable historical records, and traceable
factors/calculations.

Use Supabase Row Level Security (RLS) so users can only access data they
are authorized to access. Do not weaken security policies to make a
feature work.

## 13. Testing and academic value

The quality of implementation and evaluation matters more than the
number of features.

Prioritize: - Correct, reproducible calculations. - Input and unit
validation. - CRUD tests for activities. - Tests for recurring habit
adjustments. - Tests confirming historical records remain stable. -
Authentication and RLS tests. - Usability evaluation with representative
users, if feasible. - Documentation of factor sources, assumptions, and
limitations.

Do not claim the system is scientifically exact. Explain its scope and
limitations in the thesis.

## 14. Implementation priorities

Implement incrementally.

### Priority 1 --- Core

-   Preserve and verify the existing Calculator Wizard.
-   Support specific activity types within the five categories.
-   Allow multiple activities per day.
-   Store and retrieve activities.
-   Use documented emission factors.
-   Implement a reusable deterministic calculation module.
-   Maintain authentication and RLS.

### Priority 2 --- Low-effort tracking

-   Recurring habits.
-   Normal / Less / More / None controls.
-   Double-counting prevention.
-   Stable historical calculations.
-   Activity-based daily tracking screen.

### Priority 3 --- Insights

-   Dashboard statistics and category breakdown.
-   Goals and simple recommendations.
-   Distinguish recurring estimates from manual entries.

### Priority 4 --- Optional enhancements

-   AI-assisted text input.
-   Food photo-assisted suggestions.
-   Weekly summaries and additional personalization.

Do not start Priority 3 or 4 while important Priority 1 functionality is
incomplete.

## 15. Rules for the AI coding agent

1.  Read this document and inspect the relevant implementation before
    editing.
2.  Before a substantial architectural change, briefly explain the
    intended change.
3.  Prefer small, focused changes over large rewrites.
4.  Preserve the current visual style and responsive behavior unless
    asked to redesign.
5.  Reuse existing components, naming conventions, and database tables
    where appropriate.
6.  Check for existing functionality before creating duplicates.
7.  Never invent emission factors, sources, test results, or user data.
8.  Do not silently delete user data or change database behavior.
9.  Add validation, loading, empty, and error states.
10. Keep TypeScript types consistent across UI, server logic, and
    database access.
11. Protect private user data and keep secret keys server-side.
12. After implementation, report what changed, files changed, required
    migrations, tests/checks run, assumptions, and unfinished work.

**Most important product rule:** Make the tracker more specific and
useful without making daily tracking feel like a long survey. Combine
recurring habits, quick adjustments, and flexible activity entries.
