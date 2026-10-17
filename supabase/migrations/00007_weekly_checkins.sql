create or replace function public.save_weekly_checkin(
    p_log_date date,
    p_selections jsonb
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
    v_user_id uuid := auth.uid();
    v_assessment_id uuid;
    expected_item_count integer;
    selection_count integer;
begin
    if v_user_id is null then
        raise exception 'Authentication required';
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
        raise exception 'A selection is required for each baseline category';
    end if;

    if (
        select count(distinct selection.category)
        from jsonb_to_recordset(p_selections) as selection(category text)
    ) <> selection_count then
        raise exception 'Check-in categories must be present and unique';
    end if;

    if exists (
        select 1
        from jsonb_to_recordset(p_selections) as selection(category text, choice text)
        where selection.category is null
           or selection.choice is null
           or selection.choice not in ('less', 'same', 'more', 'none')
           or (selection.category = 'energy' and selection.choice = 'none')
           or not exists (
               select 1
               from public.assessment_items as item
               where item.assessment_id = v_assessment_id
                 and item.category::text = selection.category
           )
    ) then
        raise exception 'Invalid category or activity choice';
    end if;

    delete from public.activity_logs
    where activity_logs.user_id = v_user_id
      and activity_logs.log_date = p_log_date
      and activity_logs.notes like 'Weekly check-in:%';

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
        item.emission_factor_id,
        p_log_date,
        'Weekly check-in: ' || item.label,
        (
            item.amount * case selection.choice
                when 'less' then 0.5
                when 'same' then 1
                when 'more' then 1.5
                when 'none' then 0
            end
        )::numeric(12, 4),
        item.unit,
        item.factor_kg_co2e,
        case selection.choice
            when 'less' then 'quick_less'::public.adjustment_level
            when 'same' then 'quick_same'::public.adjustment_level
            when 'more' then 'quick_more'::public.adjustment_level
            when 'none' then 'quick_none'::public.adjustment_level
        end,
        'Weekly check-in: ' || selection.choice
    from jsonb_to_recordset(p_selections) as selection(category text, choice text)
    join public.assessment_items as item
      on item.assessment_id = v_assessment_id
     and item.category::text = selection.category;

    return true;
end;
$$;

revoke all on function public.save_weekly_checkin(date, jsonb) from public, anon;
grant execute on function public.save_weekly_checkin(date, jsonb) to authenticated;