create table if not exists public.home_energy_entries (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    period_type text not null check (period_type in ('weekly', 'monthly')),
    period_start date not null,
    period_end date not null,
    recurrence_start date not null,
    household_members smallint not null check (household_members between 1 and 1000),
    electricity_kwh numeric(12, 4) not null default 0 check (electricity_kwh >= 0),
    electricity_factor_id integer null references public.emission_factors(id) on delete set null,
    electricity_factor_name text,
    electricity_factor_kg_co2e numeric(12, 6),
    heating_kwh numeric(12, 4) not null default 0 check (heating_kwh >= 0),
    heating_factor_id integer null references public.emission_factors(id) on delete set null,
    heating_factor_name text,
    heating_factor_kg_co2e numeric(12, 6),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint home_energy_period_order check (period_start <= period_end),
    constraint home_energy_period_dates check (
        (period_type = 'weekly' and period_end = period_start + 6)
        or (
            period_type = 'monthly'
            and period_start = date_trunc('month', period_start)::date
            and period_end = ((date_trunc('month', period_start) + interval '1 month')::date - 1)
        )
    ),
    constraint home_energy_recurrence_after_period check (recurrence_start > period_end),
    constraint home_energy_usage_present check (electricity_kwh > 0 or heating_kwh > 0),
    constraint home_energy_factor_values_nonnegative check (
        (electricity_factor_kg_co2e is null or electricity_factor_kg_co2e >= 0)
        and (heating_factor_kg_co2e is null or heating_factor_kg_co2e >= 0)
    ),
    constraint home_energy_electricity_factor_snapshot check (
        electricity_kwh = 0
        or (
            electricity_factor_name is not null
            and electricity_factor_kg_co2e is not null
            and electricity_factor_kg_co2e >= 0
        )
    ),
    constraint home_energy_heating_factor_snapshot check (
        heating_kwh = 0
        or (
            heating_factor_name is not null
            and heating_factor_kg_co2e is not null
            and heating_factor_kg_co2e >= 0
        )
    ),
    constraint home_energy_period_unique unique (user_id, period_start, period_end)
);

create index if not exists home_energy_entries_user_recurrence_idx
    on public.home_energy_entries (user_id, recurrence_start desc, updated_at desc);
create index if not exists home_energy_entries_user_period_idx
    on public.home_energy_entries (user_id, period_start, period_end);

alter table public.home_energy_entries enable row level security;

create policy "Home energy entries CRUD by owner"
    on public.home_energy_entries for all
    using (user_id = auth.uid())
    with check (user_id = auth.uid());
