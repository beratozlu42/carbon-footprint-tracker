alter table public.emission_factors
    add column if not exists geographical_scope text,
    add column if not exists reference_year smallint,
    add column if not exists calculation_boundary text;

alter table public.activity_logs
    add column if not exists input_details jsonb not null default '{}'::jsonb;

alter table public.activity_logs
    add constraint activity_logs_input_details_object
    check (jsonb_typeof(input_details) = 'object');
