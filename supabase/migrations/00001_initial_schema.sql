-- =========================================================================
-- Carbon Footprint Tracker - Initial Schema
-- Supabase Auth handles `auth.users`.  All application tables reference
-- auth.users.id via RLS policies with `auth.uid()`.
-- =========================================================================

-- -------------------------------------------------------------------------
-- 1. Profiles table (extends auth.users with application metadata)
-- -------------------------------------------------------------------------
create table if not exists public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    display_name        text,
    avatar_url          text,
    country             text,
    city                text,
    yearly_goal_kg_co2e numeric(12, 2),
    created_at          timestamptz not null default now(),
    updated_at          timestamptz not null default now()
);

-- -------------------------------------------------------------------------
-- 2. Emission factor library
-- -------------------------------------------------------------------------
create type public.activity_category as enum (
    'transport',
    'energy',
    'food',
    'travel',
    'shopping'
);

create table if not exists public.emission_factors (
    id              serial primary key,
    category        activity_category not null,
    name            text not null,
    unit            text not null,                     -- e.g. 'km', 'kWh', 'kg'
    factor_kg_co2e  numeric(12, 6) not null,           -- kg CO2e per 1 unit
    description     text,
    source          text,
    is_custom       boolean not null default false,
    user_id         uuid null references auth.users(id) on delete cascade,
    created_at      timestamptz not null default now(),
    unique (category, name, user_id)
);

create index if not exists emission_factors_category_idx on public.emission_factors (category);

-- -------------------------------------------------------------------------
-- 3. Recurring habits (used to auto-generate daily activity logs)
-- -------------------------------------------------------------------------
create type public.habit_frequency as enum (
    'daily',
    'weekdays',
    'weekends',
    'weekly',
    'custom'
);

create table if not exists public.habits (
    id                  uuid primary key default gen_random_uuid(),
    user_id             uuid not null references auth.users(id) on delete cascade,
    category            activity_category not null,
    emission_factor_id  integer null references public.emission_factors(id) on delete set null,
    label               text not null,
    amount              numeric(12, 4) not null,       -- in emission_factor.unit
    frequency           habit_frequency not null default 'daily',
    active_days         smallint[] null,                -- array of iso weekdays (1=Mon..7=Sun) when frequency='custom'
    is_active           boolean not null default true,
    created_at          timestamptz not null default now(),
    updated_at          timestamptz not null default now()
);

create index if not exists habits_user_idx on public.habits (user_id);

-- -------------------------------------------------------------------------
-- 4. Activity logs (1 row per concrete activity recorded on a given day)
-- -------------------------------------------------------------------------
create type public.adjustment_level as enum (
    'auto',       -- generated from a habit
    'quick_less', -- user pressed "Less than usual"
    'quick_same', -- user pressed "Normal"
    'quick_more', -- user pressed "More than usual"
    'quick_none', -- user pressed "Did not use"
    'manual'      -- detailed manual entry
);

create table if not exists public.activity_logs (
    id                  uuid primary key default gen_random_uuid(),
    user_id             uuid not null references auth.users(id) on delete cascade,
    category            activity_category not null,
    emission_factor_id  integer null references public.emission_factors(id) on delete set null,
    habit_id            uuid null references public.habits(id) on delete set null,
    log_date            date not null,
    label               text not null,
    amount              numeric(12, 4) not null,
    unit                text not null,
    factor_kg_co2e      numeric(12, 6) not null,
    emissions_kg_co2e   numeric(12, 4) not null generated always as (amount * factor_kg_co2e) stored,
    entry_mode          adjustment_level not null default 'manual',
    notes               text,
    created_at          timestamptz not null default now(),
    updated_at          timestamptz not null default now()
);

create index if not exists activity_logs_user_date_idx on public.activity_logs (user_id, log_date desc);
create index if not exists activity_logs_category_idx on public.activity_logs (user_id, category);

-- -------------------------------------------------------------------------
-- 5. User sustainability goals
-- -------------------------------------------------------------------------
create type public.goal_period as enum ('weekly', 'monthly', 'yearly');

create table if not exists public.goals (
    id              uuid primary key default gen_random_uuid(),
    user_id         uuid not null references auth.users(id) on delete cascade,
    period          goal_period not null,
    target_kg_co2e  numeric(12, 2) not null,
    start_date      date not null,
    end_date        date null,
    is_active       boolean not null default true,
    created_at      timestamptz not null default now(),
    updated_at      timestamptz not null default now()
);

create index if not exists goals_user_idx on public.goals (user_id);

-- -------------------------------------------------------------------------
-- 6. Recommendations (rule-based, optionally AI-tagged)
-- -------------------------------------------------------------------------
create table if not exists public.recommendations (
    id              uuid primary key default gen_random_uuid(),
    user_id         uuid not null references auth.users(id) on delete cascade,
    category        activity_category,
    title           text not null,
    description     text not null,
    potential_save_kg_co2e numeric(10, 2),
    priority        smallint not null default 0,
    is_ai_generated boolean not null default false,
    is_dismissed    boolean not null default false,
    created_at      timestamptz not null default now()
);

create index if not exists recommendations_user_idx on public.recommendations (user_id, is_dismissed);

-- -------------------------------------------------------------------------
-- Row-Level Security (RLS)
-- -------------------------------------------------------------------------
alter table public.profiles          enable row level security;
alter table public.emission_factors  enable row level security;
alter table public.habits            enable row level security;
alter table public.activity_logs     enable row level security;
alter table public.goals             enable row level security;
alter table public.recommendations   enable row level security;

-- Profiles: users read/write their own row
create policy "Users can view their own profile"
    on public.profiles for select
    using (auth.uid() = id);

create policy "Users can insert their own profile"
    on public.profiles for insert
    with check (auth.uid() = id);

create policy "Users can update their own profile"
    on public.profiles for update
    using (auth.uid() = id);

-- Emission factors: read all shared + own custom; write only own custom
create policy "Read shared or own emission factors"
    on public.emission_factors for select
    using (not is_custom or user_id = auth.uid());

create policy "Insert own custom emission factors"
    on public.emission_factors for insert
    with check (is_custom and user_id = auth.uid());

create policy "Update own custom emission factors"
    on public.emission_factors for update
    using (is_custom and user_id = auth.uid());

create policy "Delete own custom emission factors"
    on public.emission_factors for delete
    using (is_custom and user_id = auth.uid());

-- Habits: user owns their rows
create policy "Habits CRUD by owner"
    on public.habits for all
    using (user_id = auth.uid())
    with check (user_id = auth.uid());

-- Activity logs: user owns their rows
create policy "Activity logs CRUD by owner"
    on public.activity_logs for all
    using (user_id = auth.uid())
    with check (user_id = auth.uid());

-- Goals: user owns their rows
create policy "Goals CRUD by owner"
    on public.goals for all
    using (user_id = auth.uid())
    with check (user_id = auth.uid());

-- Recommendations: user owns their rows
create policy "Recommendations CRUD by owner"
    on public.recommendations for all
    using (user_id = auth.uid())
    with check (user_id = auth.uid());

-- -------------------------------------------------------------------------
-- Trigger: auto-create a profile row when a new user signs up
-- -------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
    insert into public.profiles (id, display_name, avatar_url)
    values (
        new.id,
        coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
        new.raw_user_meta_data ->> 'avatar_url'
    );
    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function public.handle_new_user();

-- -------------------------------------------------------------------------
-- Seed: shared emission factors (rough estimates; cite sources in thesis)
-- -------------------------------------------------------------------------
insert into public.emission_factors (category, name, unit, factor_kg_co2e, description, source, is_custom)
values
    -- TRANSPORT
    ('transport', 'Car (petrol)',          'km',   0.192, 'Small-medium petrol car, driver only',             'IEA/EEA EF 2024 average', false),
    ('transport', 'Car (diesel)',          'km',   0.171, 'Small-medium diesel car, driver only',             'IEA/EEA EF 2024 average', false),
    ('transport', 'Car (electric)',        'km',   0.053, 'BEV average EU grid mix',                           'IEA/EEA EF 2024 average', false),
    ('transport', 'Bus',                   'km',   0.089, 'Local public bus average occupancy',                'EEA 2023',                false),
    ('transport', 'Train (national)',      'km',   0.041, 'Intercity passenger rail average',                  'EEA 2023',                false),
    ('transport', 'Train (urban/metro)',   'km',   0.035, 'Urban metro / tram average',                        'EEA 2023',                false),
    ('transport', 'Bicycle',               'km',   0.000, 'Active travel, zero tailpipe',                      'By definition',           false),
    ('transport', 'Walking',               'km',   0.000, 'Active travel, zero tailpipe',                      'By definition',           false),
    ('transport', 'Motorbike',             'km',   0.115, 'Average motorbike < 250cc',                         'EEA 2023',                false),

    -- ENERGY
    ('energy', 'Electricity (EU mix)',     'kWh',  0.276, 'Average EU grid carbon intensity 2024',             'EEA/Eurostat',            false),
    ('energy', 'Natural gas heating',      'kWh',  0.202, 'Combustion + upstream for natural gas',             'IPCC AR6 default',        false),
    ('energy', 'Heating oil',              'kWh',  0.267, 'Heating oil combustion + upstream',                 'IPCC AR6 default',        false),
    ('energy', 'District heating',         'kWh',  0.120, 'Average EU district heating mix',                   'Eurostat estimates',      false),
    ('energy', 'Propane / LPG',            'kWh',  0.215, 'LPG combustion average',                            'IPCC AR6 default',        false),

    -- FOOD (per kg of food item, typical values)
    ('food', 'Beef (herd)',                'kg',  27.000, 'GHG per kg bovine meat herd average',               'Poore & Nemecek 2018',    false),
    ('food', 'Beef (dairy herd)',          'kg',  15.000, 'Dairy-cohort beef average',                         'Poore & Nemecek 2018',    false),
    ('food', 'Pork',                       'kg',   7.600, 'Pork meat average',                                 'Poore & Nemecek 2018',    false),
    ('food', 'Chicken / poultry',          'kg',   5.700, 'Poultry meat average',                              'Poore & Nemecek 2018',    false),
    ('food', 'Fish (farmed)',              'kg',   6.100, 'Average farmed finfish',                            'Poore & Nemecek 2018',    false),
    ('food', 'Cheese',                     'kg',   8.500, 'Cow milk cheese average',                           'Poore & Nemecek 2018',    false),
    ('food', 'Milk (cow)',                 'kg',   2.800, 'Cow milk 1L ~ 1.03 kg average',                     'Poore & Nemecek 2018',    false),
    ('food', 'Eggs',                       'kg',   3.400, 'Hen eggs average per kg',                           'Poore & Nemecek 2018',    false),
    ('food', 'Rice',                       'kg',   2.700, 'Rice (paddy) average global',                       'Poore & Nemecek 2018',    false),
    ('food', 'Bread / wheat products',     'kg',   1.400, 'Wheat-based products average',                      'Poore & Nemecek 2018',    false),
    ('food', 'Vegetables (fresh)',         'kg',   0.500, 'Fresh vegetables average',                          'Poore & Nemecek 2018',    false),
    ('food', 'Fruit (fresh)',              'kg',   0.700, 'Fresh fruit average',                               'Poore & Nemecek 2018',    false),
    ('food', 'Legumes (dried)',            'kg',   1.000, 'Beans / lentils / chickpeas average',               'Poore & Nemecek 2018',    false),
    ('food', 'Chocolate',                  'kg',  17.000, 'Cocoa products average',                            'Poore & Nemecek 2018',    false),

    -- TRAVEL
    ('travel', 'Flight (short-haul <1500km economy)', 'km', 0.255, 'Passenger km short-haul economy avg', 'ICAO/GOV.UK 2024 methodology', false),
    ('travel', 'Flight (long-haul >1500km economy)',  'km', 0.195, 'Passenger km long-haul economy avg',  'ICAO/GOV.UK 2024 methodology', false),
    ('travel', 'Ferry (passenger)',        'km',   0.116, 'Passenger ferry average occupancy',                 'EEA 2023',                false),

    -- SHOPPING & CONSUMPTION
    ('shopping', 'Clothing & footwear',    'EUR',  0.650, 'Average kg CO2e per EUR spent on clothing',         'EE MRIO IO-average',      false),
    ('shopping', 'Electronics / appliances','EUR', 0.420, 'Average kg CO2e per EUR on electronics',            'EE MRIO IO-average',      false),
    ('shopping', 'Furniture / household',  'EUR',  0.720, 'Average kg CO2e per EUR on furniture',              'EE MRIO IO-average',      false),
    ('shopping', 'Other goods & services', 'EUR',  0.380, 'Fallback consumption factor',                       'EE MRIO rough average',   false)
on conflict (category, name, user_id) do nothing;
