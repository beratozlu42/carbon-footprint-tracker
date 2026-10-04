alter table public.profiles
    add column if not exists wizard_completed_at timestamptz;

-- Preserve one-time completion for users who finished before this marker existed.
update public.profiles as profile
set wizard_completed_at = (
    select min(activity.created_at)
    from public.activity_logs as activity
    where activity.user_id = profile.id
      and activity.notes = 'Weekly estimate from footprint wizard'
)
where profile.wizard_completed_at is null
  and exists (
      select 1
      from public.activity_logs as activity
      where activity.user_id = profile.id
        and activity.notes = 'Weekly estimate from footprint wizard'
  );

create or replace function public.complete_footprint_wizard(p_activities jsonb)
returns boolean
language plpgsql
security invoker
set search_path = public
as $$
begin
    if auth.uid() is null then
        raise exception 'Authentication required';
    end if;

    if coalesce(jsonb_typeof(p_activities), '') <> 'array'
       or jsonb_array_length(p_activities) = 0 then
        raise exception 'At least one activity is required';
    end if;

    update public.profiles
    set wizard_completed_at = now()
    where id = auth.uid()
      and wizard_completed_at is null;

    if not found then
        return false;
    end if;

    insert into public.activity_logs (
        user_id,
        category,
        emission_factor_id,
        log_date,
        label,
        amount,
        unit,
        factor_kg_co2e,
        entry_mode,
        notes
    )
    select
        auth.uid(),
        activity.category::public.activity_category,
        activity.emission_factor_id,
        activity.log_date,
        activity.label,
        activity.amount,
        activity.unit,
        activity.factor_kg_co2e,
        'manual',
        'Weekly estimate from footprint wizard'
    from jsonb_to_recordset(p_activities) as activity(
        category text,
        emission_factor_id integer,
        log_date date,
        label text,
        amount numeric,
        unit text,
        factor_kg_co2e numeric
    );

    return true;
end;
$$;

revoke all on function public.complete_footprint_wizard(jsonb) from public;
grant execute on function public.complete_footprint_wizard(jsonb) to authenticated;
