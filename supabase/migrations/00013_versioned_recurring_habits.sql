alter table public.habits
    add column if not exists effective_from date not null default current_date,
    add column if not exists effective_to date,
    add column if not exists factor_name text,
    add column if not exists factor_unit text,
    add column if not exists factor_kg_co2e numeric(12, 6),
    add column if not exists factor_source text,
    add column if not exists factor_geographical_scope text,
    add column if not exists factor_reference_year smallint,
    add column if not exists factor_calculation_boundary text;

update public.habits as habit
set
    effective_from = habit.created_at::date,
    factor_name = factor.name,
    factor_unit = factor.unit,
    factor_kg_co2e = factor.factor_kg_co2e,
    factor_source = factor.source,
    factor_geographical_scope = factor.geographical_scope,
    factor_reference_year = factor.reference_year,
    factor_calculation_boundary = factor.calculation_boundary
from public.emission_factors as factor
where habit.emission_factor_id = factor.id
  and habit.factor_name is null;

comment on column public.habits.active_days is
    'ISO weekdays (1=Mon..7=Sun). Weekly routines store exactly one day; custom routines store one or more days.';

create unique index if not exists activity_logs_habit_date_unique
    on public.activity_logs (habit_id, log_date);

create or replace function public.save_habit_version(
    p_habit_id uuid,
    p_category public.activity_category,
    p_emission_factor_id integer,
    p_amount numeric,
    p_frequency text,
    p_active_days smallint[]
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
    v_user_id uuid := auth.uid();
    v_factor public.emission_factors%rowtype;
    v_new_habit_id uuid;
begin
    if v_user_id is null then
        raise exception 'Authentication required';
    end if;

    if p_amount is null or p_amount <= 0 or p_amount > 99999999.9999 then
        raise exception 'Habit quantity must be greater than zero and within the supported range';
    end if;

    if p_frequency is null or p_frequency not in ('daily', 'weekdays', 'weekends', 'weekly', 'custom') then
        raise exception 'Habit frequency is invalid';
    end if;

    if p_frequency in ('weekly', 'custom') then
        if coalesce(array_length(p_active_days, 1), 0) = 0
           or exists (select 1 from unnest(p_active_days) as active_day(value) where value < 1 or value > 7)
           or cardinality(p_active_days) <> (
               select count(distinct value)
               from unnest(p_active_days) as active_day(value)
           ) then
            raise exception 'Choose one or more valid weekdays for this habit';
        end if;
        if p_frequency = 'weekly' and cardinality(p_active_days) <> 1 then
            raise exception 'A weekly habit must have exactly one weekday';
        end if;
    elsif coalesce(cardinality(p_active_days), 0) > 0 then
        raise exception 'Weekday selections do not apply to this frequency';
    end if;

    select factor.*
    into v_factor
    from public.emission_factors as factor
    where factor.id = p_emission_factor_id
      and factor.category = p_category
      and (not factor.is_custom or factor.user_id = v_user_id);

    if not found then
        raise exception 'The selected emission factor is unavailable for this category';
    end if;

    if p_habit_id is not null then
        update public.habits
        set is_active = false,
            effective_to = current_date,
            updated_at = now()
        where id = p_habit_id
          and user_id = v_user_id
          and is_active;

        if not found then
            raise exception 'The active habit could not be found; reload and try again';
        end if;
    end if;

    insert into public.habits (
        user_id,
        category,
        emission_factor_id,
        label,
        amount,
        frequency,
        active_days,
        is_active,
        effective_from,
        factor_name,
        factor_unit,
        factor_kg_co2e,
        factor_source,
        factor_geographical_scope,
        factor_reference_year,
        factor_calculation_boundary
    )
    values (
        v_user_id,
        p_category,
        v_factor.id,
        v_factor.name,
        p_amount,
        p_frequency::public.habit_frequency,
        case when p_frequency in ('weekly', 'custom') then p_active_days else null end,
        true,
        current_date + 1,
        v_factor.name,
        v_factor.unit,
        v_factor.factor_kg_co2e,
        v_factor.source,
        v_factor.geographical_scope,
        v_factor.reference_year,
        v_factor.calculation_boundary
    )
    returning id into v_new_habit_id;

    return v_new_habit_id;
end;
$$;

create or replace function public.archive_habit(p_habit_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = public
as $$
begin
    if auth.uid() is null then
        raise exception 'Authentication required';
    end if;

    update public.habits
    set is_active = false,
        effective_to = current_date,
        updated_at = now()
    where id = p_habit_id
      and user_id = auth.uid()
      and is_active;

    return found;
end;
$$;

create or replace function public.save_habit_adjustment(
    p_habit_id uuid,
    p_log_date date,
    p_level text
)
returns boolean
language plpgsql
security invoker
set search_path = public
as $$
declare
    v_habit public.habits%rowtype;
    v_weekday smallint;
    v_amount numeric(12, 4);
    v_mode public.adjustment_level;
    v_rows integer;
begin
    if auth.uid() is null then
        raise exception 'Authentication required';
    end if;

    if p_log_date is null or p_log_date > current_date then
        raise exception 'Routine adjustments can only be recorded through today';
    end if;

    if p_level is null or p_level not in ('less', 'normal', 'more', 'none') then
        raise exception 'Routine adjustment is invalid';
    end if;

    select habit.*
    into v_habit
    from public.habits as habit
    where habit.id = p_habit_id
      and habit.user_id = auth.uid()
      and habit.effective_from <= p_log_date
      and (habit.effective_to is null or habit.effective_to >= p_log_date);

    if not found then
        raise exception 'No recurring habit is active for this date';
    end if;

    v_weekday := extract(isodow from p_log_date)::smallint;
    if v_habit.frequency = 'daily' then
        null;
    elsif v_habit.frequency = 'weekdays' and v_weekday <= 5 then
        null;
    elsif v_habit.frequency = 'weekends' and v_weekday >= 6 then
        null;
    elsif v_habit.frequency in ('weekly', 'custom')
          and coalesce(v_weekday = any(v_habit.active_days), false) then
        null;
    else
        raise exception 'This habit is not scheduled for the selected date';
    end if;

    if v_habit.factor_name is null or v_habit.factor_unit is null or v_habit.factor_kg_co2e is null then
        raise exception 'This habit has no saved factor snapshot and cannot be adjusted safely';
    end if;
    if p_level = 'more' and v_habit.amount > 66666666.6666 then
        raise exception 'The More adjustment exceeds the supported quantity range';
    end if;

    v_amount := case p_level
        when 'less' then (v_habit.amount * 0.5)::numeric(12, 4)
        when 'normal' then v_habit.amount
        when 'more' then (v_habit.amount * 1.5)::numeric(12, 4)
        when 'none' then 0
    end;
    v_mode := case p_level
        when 'less' then 'quick_less'::public.adjustment_level
        when 'normal' then 'quick_same'::public.adjustment_level
        when 'more' then 'quick_more'::public.adjustment_level
        when 'none' then 'quick_none'::public.adjustment_level
    end;

    insert into public.activity_logs (
        user_id,
        category,
        emission_factor_id,
        habit_id,
        log_date,
        label,
        amount,
        unit,
        factor_kg_co2e,
        entry_mode,
        notes,
        input_details
    )
    values (
        auth.uid(),
        v_habit.category,
        v_habit.emission_factor_id,
        v_habit.id,
        p_log_date,
        v_habit.label,
        v_amount,
        v_habit.factor_unit,
        v_habit.factor_kg_co2e,
        v_mode,
        'Routine adjustment: ' || p_level,
        jsonb_build_object(
            'quantity', v_amount,
            'unit', v_habit.factor_unit,
            'habit_amount', v_habit.amount,
            'adjustment', p_level,
            'factor_name', v_habit.factor_name,
            'factor_source', v_habit.factor_source,
            'geographical_scope', v_habit.factor_geographical_scope,
            'reference_year', v_habit.factor_reference_year,
            'calculation_boundary', v_habit.factor_calculation_boundary
        )
    )
    on conflict (habit_id, log_date) do update
    set category = excluded.category,
        emission_factor_id = excluded.emission_factor_id,
        label = excluded.label,
        amount = excluded.amount,
        unit = excluded.unit,
        factor_kg_co2e = excluded.factor_kg_co2e,
        entry_mode = excluded.entry_mode,
        notes = excluded.notes,
        input_details = excluded.input_details,
        updated_at = now()
    where public.activity_logs.user_id = auth.uid();

    get diagnostics v_rows = row_count;
    if v_rows = 0 then
        raise exception 'Routine adjustment was not saved for this account';
    end if;

    return true;
end;
$$;

revoke all on function public.save_habit_version(uuid, public.activity_category, integer, numeric, text, smallint[]) from public, anon;
revoke all on function public.archive_habit(uuid) from public, anon;
revoke all on function public.save_habit_adjustment(uuid, date, text) from public, anon;
grant execute on function public.save_habit_version(uuid, public.activity_category, integer, numeric, text, smallint[]) to authenticated;
grant execute on function public.archive_habit(uuid) to authenticated;
grant execute on function public.save_habit_adjustment(uuid, date, text) to authenticated;
