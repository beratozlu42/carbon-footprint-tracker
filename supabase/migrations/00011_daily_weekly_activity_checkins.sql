create or replace function public.save_activity_checkin(
    p_log_date date,
    p_selections jsonb,
    p_frequency text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
    v_user_id uuid := auth.uid();
    v_assessment_id uuid;
    v_frequency text;
    v_note_prefix text;
    expected_item_count integer;
    selection_count integer;
begin
    if v_user_id is null then
        raise exception 'Authentication required';
    end if;

    select profile.check_in_frequency
    into v_frequency
    from public.profiles as profile
    where profile.id = v_user_id;

    if not found then
        raise exception 'Profile preferences are unavailable';
    end if;

    if p_frequency is distinct from v_frequency then
        raise exception 'Check-in frequency changed; reload the page before saving';
    end if;

    if v_frequency = 'daily' then
        v_note_prefix := 'Daily check-in:';
    elsif v_frequency = 'weekly' then
        v_note_prefix := 'Weekly check-in:';
    else
        raise exception 'Saved check-in frequency is invalid';
    end if;

    if coalesce(jsonb_typeof(p_selections), '') <> 'array' then
        raise exception 'Check-in selections must be an array';
    end if;

    selection_count := jsonb_array_length(p_selections);
    if selection_count = 0 or selection_count > 5 then
        raise exception 'A check-in must contain between one and five categories';
    end if;

    perform pg_advisory_xact_lock(hashtext(v_user_id::text), hashtext(p_log_date::text));

    select assessment.id
    into v_assessment_id
    from public.footprint_assessments as assessment
    where assessment.user_id = v_user_id
    order by assessment.assessment_date desc, assessment.created_at desc
    limit 1;

    if v_assessment_id is null then
        raise exception 'Complete the footprint wizard before checking in';
    end if;

    select count(*)
    into expected_item_count
    from public.assessment_items as item
    where item.assessment_id = v_assessment_id;

    if selection_count <> expected_item_count then
        raise exception 'A check-in selection is required for each baseline category';
    end if;

    if (
        select count(distinct selection.category)
        from jsonb_to_recordset(p_selections) as selection(category text)
    ) <> selection_count then
        raise exception 'Check-in categories must be present and unique';
    end if;

    if exists (
        select 1
        from jsonb_to_recordset(p_selections) as selection(
            category text,
            choice_id text,
            emission_factor_id integer,
            amount numeric
        )
        where selection.category is null
           or selection.choice_id is null
           or btrim(selection.choice_id) = ''
           or selection.emission_factor_id is null
           or selection.amount is null
           or selection.amount < 0
           or not exists (
               select 1
               from public.assessment_items as item
               where item.assessment_id = v_assessment_id
                 and item.category::text = selection.category
           )
           or not exists (
               select 1
               from public.emission_factors as factor
               where factor.id = selection.emission_factor_id
                 and factor.category::text = selection.category
                 and (not factor.is_custom or factor.user_id = v_user_id)
           )
    ) then
        raise exception 'Invalid category, emission factor, or check-in amount';
    end if;

    delete from public.activity_logs
    where activity_logs.user_id = v_user_id
      and activity_logs.log_date = p_log_date
      and activity_logs.notes like v_note_prefix || '%';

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
        v_user_id,
        item.category,
        factor.id,
        p_log_date,
        v_note_prefix || ' ' || factor.name,
        selection.amount::numeric(12, 4),
        factor.unit,
        factor.factor_kg_co2e,
        'manual'::public.adjustment_level,
        v_note_prefix || ' ' || selection.choice_id
    from jsonb_to_recordset(p_selections) as selection(
        category text,
        choice_id text,
        emission_factor_id integer,
        amount numeric
    )
    join public.assessment_items as item
      on item.assessment_id = v_assessment_id
     and item.category::text = selection.category
    join public.emission_factors as factor
      on factor.id = selection.emission_factor_id
     and factor.category = item.category
     and (not factor.is_custom or factor.user_id = v_user_id);

    return true;
end;
$$;

revoke all on function public.save_activity_checkin(date, jsonb, text) from public, anon;
grant execute on function public.save_activity_checkin(date, jsonb, text) to authenticated;
