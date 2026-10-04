create table public.footprint_assessments (
    id                          uuid primary key default gen_random_uuid(),
    user_id                     uuid not null references auth.users(id) on delete cascade,
    assessment_date             date not null default current_date,
    total_footprint_kg_co2e     numeric(12, 4) not null check (total_footprint_kg_co2e >= 0),
    created_at                  timestamptz not null default now()
);

create index footprint_assessments_user_date_idx
    on public.footprint_assessments (user_id, assessment_date desc);

create table public.assessment_items (
    id                  uuid primary key default gen_random_uuid(),
    assessment_id       uuid not null references public.footprint_assessments(id) on delete cascade,
    category            public.activity_category not null,
    emission_factor_id  integer null references public.emission_factors(id) on delete set null,
    label               text not null,
    factor_name         text not null,
    factor_source       text,
    amount              numeric(12, 4) not null check (amount >= 0),
    unit                text not null,
    factor_kg_co2e      numeric(12, 6) not null check (factor_kg_co2e >= 0),
    emissions_kg_co2e   numeric(12, 4) generated always as (amount * factor_kg_co2e) stored,
    unique (assessment_id, category)
);

create index assessment_items_assessment_idx
    on public.assessment_items (assessment_id);

alter table public.footprint_assessments enable row level security;
alter table public.assessment_items enable row level security;

create policy "Users can view their own footprint assessments"
    on public.footprint_assessments for select
    using (user_id = auth.uid());

create policy "Users can view items from their own assessments"
    on public.assessment_items for select
    using (
        exists (
            select 1
            from public.footprint_assessments as assessment
            where assessment.id = assessment_id
              and assessment.user_id = auth.uid()
        )
    );

revoke all on public.footprint_assessments from anon, authenticated;
revoke all on public.assessment_items from anon, authenticated;
grant select on public.footprint_assessments, public.assessment_items to authenticated;

-- Move wizard snapshots written by the previous implementation out of daily logs.
do $$
declare
    legacy_assessment record;
    new_assessment_id uuid;
begin
    for legacy_assessment in
        select
            user_id,
            log_date,
            created_at,
            sum(emissions_kg_co2e)::numeric(12, 4) as total_footprint_kg_co2e
        from public.activity_logs
        where notes = 'Weekly estimate from footprint wizard'
        group by user_id, log_date, created_at
    loop
        insert into public.footprint_assessments (
            user_id,
            assessment_date,
            total_footprint_kg_co2e,
            created_at
        )
        values (
            legacy_assessment.user_id,
            legacy_assessment.log_date,
            legacy_assessment.total_footprint_kg_co2e,
            legacy_assessment.created_at
        )
        returning id into new_assessment_id;

        insert into public.assessment_items (
            assessment_id,
            category,
            emission_factor_id,
            label,
            factor_name,
            factor_source,
            amount,
            unit,
            factor_kg_co2e
        )
        select
            new_assessment_id,
            activity.category,
            activity.emission_factor_id,
            activity.label,
            coalesce(factor.name, activity.label),
            factor.source,
            activity.amount,
            activity.unit,
            activity.factor_kg_co2e
        from public.activity_logs as activity
        left join public.emission_factors as factor
            on factor.id = activity.emission_factor_id
        where activity.user_id = legacy_assessment.user_id
          and activity.log_date = legacy_assessment.log_date
          and activity.created_at = legacy_assessment.created_at
          and activity.notes = 'Weekly estimate from footprint wizard';
    end loop;
end;
$$;

delete from public.activity_logs
where notes = 'Weekly estimate from footprint wizard';

-- Replace the previous RPC while preserving its atomic one-time completion guard.
drop function if exists public.complete_footprint_wizard(jsonb);

create function public.complete_footprint_wizard(p_items jsonb)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
    new_assessment_id uuid;
    assessment_total numeric(12, 4);
begin
    if auth.uid() is null then
        raise exception 'Authentication required';
    end if;

    if coalesce(jsonb_typeof(p_items), '') <> 'array' then
        raise exception 'Assessment items must be an array';
    end if;

    if jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 5 then
        raise exception 'An assessment must contain between one and five items';
    end if;

    if (
        select count(distinct item.category)
        from jsonb_to_recordset(p_items) as item(category text)
    ) <> jsonb_array_length(p_items) then
        raise exception 'Assessment categories must be present and unique';
    end if;

    update public.profiles
    set wizard_completed_at = now()
    where id = auth.uid()
            and wizard_completed_at is null
            and not exists (
                    select 1
                    from public.footprint_assessments as assessment
                    where assessment.user_id = auth.uid()
            );

    if not found then
        return false;
    end if;

    select sum(item.amount * item.factor_kg_co2e)::numeric(12, 4)
    into assessment_total
    from jsonb_to_recordset(p_items) as item(
        amount numeric,
        factor_kg_co2e numeric
    );

    insert into public.footprint_assessments (
        user_id,
        total_footprint_kg_co2e
    )
    values (auth.uid(), assessment_total)
    returning id into new_assessment_id;

    insert into public.assessment_items (
        assessment_id,
        category,
        emission_factor_id,
        label,
        factor_name,
        factor_source,
        amount,
        unit,
        factor_kg_co2e
    )
    select
        new_assessment_id,
        item.category::public.activity_category,
        item.emission_factor_id,
        item.label,
        item.factor_name,
        item.factor_source,
        item.amount,
        item.unit,
        item.factor_kg_co2e
    from jsonb_to_recordset(p_items) as item(
        category text,
        emission_factor_id integer,
        label text,
        factor_name text,
        factor_source text,
        amount numeric,
        unit text,
        factor_kg_co2e numeric
    );

    return true;
end;
$$;

revoke all on function public.complete_footprint_wizard(jsonb) from public, anon;
grant execute on function public.complete_footprint_wizard(jsonb) to authenticated;
